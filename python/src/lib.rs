//! The Python binding. Places are counted in code points, as Python counts a `str`.

use std::path::PathBuf;
use std::sync::Arc;

use kirimoji::{Script, Units};
use pyo3::exceptions::PyTypeError;
use pyo3::prelude::*;
use pyo3::types::{PyBytes, PyString};

fn error(py: Python<'_>, code: &str, message: String) -> PyErr {
    let made = py
        .import("kirimoji._errors")
        .and_then(|m| m.getattr("KirimojiError"))
        .and_then(|class| class.call1((code, message)));
    match made {
        Ok(value) => PyErr::from_value(value),
        Err(error) => error,
    }
}

fn units_of(py: Python<'_>, units: &str) -> PyResult<Units> {
    match units {
        "short" => Ok(Units::Short),
        "long" => Ok(Units::Long),
        _ => Err(error(py, "bad-argument", format!("kirimoji: units are \"short\" or \"long\", not \"{units}\""))),
    }
}

fn script_of(py: Python<'_>, script: &str) -> PyResult<Script> {
    match script {
        "hiragana" => Ok(Script::Hiragana),
        "katakana" => Ok(Script::Katakana),
        "latin" => Ok(Script::Latin),
        _ => Err(error(
            py,
            "bad-argument",
            format!("kirimoji: a script is \"hiragana\", \"katakana\" or \"latin\", not \"{script}\""),
        )),
    }
}

/// Turns byte offsets into code points; asked in any order, quickest when they rise.
struct Points<'a> {
    text: &'a str,
    byte: usize,
    point: usize,
}

impl<'a> Points<'a> {
    fn new(text: &'a str) -> Self {
        Self { text, byte: 0, point: 0 }
    }
    fn at(&mut self, byte: usize) -> usize {
        if byte >= self.byte {
            self.point += self.text[self.byte..byte].chars().count();
        } else {
            self.point -= self.text[byte..self.byte].chars().count();
        }
        self.byte = byte;
        self.point
    }
}

fn quoted(py: Python<'_>, text: &str) -> PyResult<String> {
    Ok(PyString::new(py, text).repr()?.to_string())
}

/// One word of a text: `text[word.start:word.end] == word.surface`.
#[pyclass(frozen, get_all, eq, hash, module = "kirimoji")]
#[derive(Clone, PartialEq, Eq, Hash)]
struct Word {
    surface: String,
    start: usize,
    end: usize,
    reading: String,
    base: String,
    pos: String,
    known: bool,
}

#[pymethods]
impl Word {
    fn __repr__(&self, py: Python<'_>) -> PyResult<String> {
        Ok(format!(
            "Word(surface={}, start={}, end={}, reading={}, base={}, pos={}, known={})",
            quoted(py, &self.surface)?,
            self.start,
            self.end,
            quoted(py, &self.reading)?,
            quoted(py, &self.base)?,
            quoted(py, &self.pos)?,
            if self.known { "True" } else { "False" }
        ))
    }
}

/// A stretch of the reading: `text[piece.start:piece.end]` is what `piece.text` reads.
#[pyclass(frozen, get_all, eq, hash, module = "kirimoji")]
#[derive(Clone, PartialEq, Eq, Hash)]
struct Piece {
    start: usize,
    end: usize,
    text: String,
    space: String,
}

#[pymethods]
impl Piece {
    fn __repr__(&self, py: Python<'_>) -> PyResult<String> {
        Ok(format!(
            "Piece(start={}, end={}, text={}, space={})",
            self.start,
            self.end,
            quoted(py, &self.text)?,
            quoted(py, &self.space)?
        ))
    }
}

/// A stretch of the text, with the kana to set over it when it needs any.
#[pyclass(frozen, get_all, eq, hash, module = "kirimoji")]
#[derive(Clone, PartialEq, Eq, Hash)]
struct Part {
    text: String,
    start: usize,
    end: usize,
    reading: Option<String>,
}

#[pymethods]
impl Part {
    fn __repr__(&self, py: Python<'_>) -> PyResult<String> {
        Ok(format!(
            "Part(text={}, start={}, end={}, reading={})",
            quoted(py, &self.text)?,
            self.start,
            self.end,
            self.reading.as_deref().map_or(Ok("None".into()), |r| quoted(py, r))?
        ))
    }
}

/// A word of the dictionary as one place in a text could start it.
#[pyclass(frozen, get_all, eq, hash, module = "kirimoji")]
#[derive(Clone, PartialEq, Eq, Hash)]
struct Candidate {
    surface: String,
    reading: String,
    cost: i32,
}

#[pymethods]
impl Candidate {
    fn __repr__(&self, py: Python<'_>) -> PyResult<String> {
        Ok(format!(
            "Candidate(surface={}, reading={}, cost={})",
            quoted(py, &self.surface)?,
            quoted(py, &self.reading)?,
            self.cost
        ))
    }
}

#[derive(Clone)]
enum Inner {
    Bundled(&'static kirimoji::Model),
    Read(Arc<kirimoji::Model>),
}

/// The dictionary and the connection costs, ready to split with.
#[pyclass(frozen, module = "kirimoji")]
struct Model {
    inner: Inner,
}

impl Model {
    fn model(&self) -> &kirimoji::Model {
        match &self.inner {
            Inner::Bundled(model) => model,
            Inner::Read(model) => model,
        }
    }
}

#[pymethods]
impl Model {
    /// `Model(path)` or `Model(bytes)`: a `.bin` or `.bin.gz` model file.
    #[new]
    fn new(py: Python<'_>, source: &Bound<'_, PyAny>) -> PyResult<Self> {
        let read = if let Ok(bytes) = source.cast::<PyBytes>() {
            let data = bytes.as_bytes();
            py.detach(|| kirimoji::Model::from_bytes(data))
        } else if let Ok(path) = source.extract::<PathBuf>() {
            py.detach(|| kirimoji::Model::open(path))
        } else {
            return Err(PyTypeError::new_err("Model takes the path of a model file, or its bytes"));
        };
        match read {
            Ok(model) => Ok(Self { inner: Inner::Read(Arc::new(model)) }),
            Err(e) => Err(error(py, e.kind().code(), e.to_string())),
        }
    }

    /// A model inside the package: `"m"` (the default), `"m1"` or `"s"`.
    #[staticmethod]
    #[pyo3(signature = (name="m"))]
    fn bundled(py: Python<'_>, name: &str) -> PyResult<Self> {
        let model = match name {
            "m" => py.detach(kirimoji::Model::bundled),
            "m1" => py.detach(kirimoji::Model::bundled_m1),
            "s" => py.detach(kirimoji::Model::bundled_s),
            _ => {
                let message = format!("kirimoji: a model is \"m\", \"m1\" or \"s\", not \"{name}\"");
                return Err(error(py, "bad-argument", message));
            }
        };
        Ok(Self { inner: Inner::Bundled(model) })
    }

    /// How many rows the word list has.
    #[getter]
    fn words(&self) -> usize {
        self.model().words()
    }

    #[pyo3(signature = (text, *, units="short"))]
    fn split(&self, py: Python<'_>, text: &str, units: &str) -> PyResult<Vec<Word>> {
        let units = units_of(py, units)?;
        let model = self.model();
        Ok(py.detach(|| {
            let mut points = Points::new(text);
            model
                .split_with(text, units)
                .into_iter()
                .map(|w| Word {
                    start: points.at(w.start),
                    end: points.at(w.end),
                    surface: w.surface,
                    reading: w.reading,
                    base: w.base,
                    pos: w.pos.to_owned(),
                    known: w.known,
                })
                .collect()
        }))
    }

    #[pyo3(signature = (text, *, script="hiragana", units="short"))]
    fn read(&self, py: Python<'_>, text: &str, script: &str, units: &str) -> PyResult<String> {
        let (script, units) = (script_of(py, script)?, units_of(py, units)?);
        let model = self.model();
        Ok(py.detach(|| model.read_with(text, units, script)))
    }

    #[pyo3(signature = (text, *, script="hiragana", units="short"))]
    fn readings(&self, py: Python<'_>, text: &str, script: &str, units: &str) -> PyResult<Vec<Piece>> {
        let (script, units) = (script_of(py, script)?, units_of(py, units)?);
        let model = self.model();
        Ok(py.detach(|| {
            let mut points = Points::new(text);
            model
                .readings(text, units, script)
                .into_iter()
                .map(|p| Piece { start: points.at(p.start), end: points.at(p.end), text: p.text, space: p.space })
                .collect()
        }))
    }

    #[pyo3(signature = (text, *, units="short"))]
    fn furigana(&self, py: Python<'_>, text: &str, units: &str) -> PyResult<Vec<Part>> {
        let units = units_of(py, units)?;
        let model = self.model();
        Ok(py.detach(|| {
            let mut points = Points::new(text);
            model
                .furigana_with(text, units)
                .into_iter()
                .map(|p| Part { start: points.at(p.start), end: points.at(p.end), text: p.text, reading: p.reading })
                .collect()
        }))
    }

    #[pyo3(signature = (text, *, units="short"))]
    fn ruby_html(&self, py: Python<'_>, text: &str, units: &str) -> PyResult<String> {
        let units = units_of(py, units)?;
        let model = self.model();
        Ok(py.detach(|| kirimoji::parts_to_ruby_html(&model.furigana_with(text, units))))
    }

    /// The dictionary words that start at code point `start`, cheapest first.
    fn words_at(&self, text: &str, start: usize) -> Vec<Candidate> {
        let Some((byte, _)) = text.char_indices().nth(start) else { return Vec::new() };
        self.model()
            .words_at(text, byte)
            .into_iter()
            .map(|c| Candidate { surface: c.surface, reading: c.reading, cost: c.cost })
            .collect()
    }

    fn __repr__(&self) -> String {
        format!("Model(words={})", self.model().words())
    }
}

#[pyfunction]
fn pos_name(pos: &str) -> String {
    kirimoji::pos_name(pos).to_owned()
}

#[pymodule]
fn _kirimoji(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_class::<Model>()?;
    m.add_class::<Word>()?;
    m.add_class::<Piece>()?;
    m.add_class::<Part>()?;
    m.add_class::<Candidate>()?;
    m.add_function(wrap_pyfunction!(pos_name, m)?)?;
    m.add("__version__", env!("CARGO_PKG_VERSION"))?;
    Ok(())
}
