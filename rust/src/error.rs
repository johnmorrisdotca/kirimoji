use std::fmt;

/// What went wrong, as a short fixed word: a wrong model is told from a wrong argument.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[non_exhaustive]
pub enum ErrorKind {
    /// The data is no model of this format.
    NotAModel,
    /// Part of the file is missing, or something was added to it.
    ModelCutShort,
    /// A later version of the package made the model.
    ModelNewer,
    /// The file is whole and its contents have changed, or they do not fit together.
    ModelDamaged,
    /// A function was given something it does not take.
    BadArgument,
    /// The model file could not be read from disk.
    Io,
}

impl ErrorKind {
    /// The same word as the TypeScript version's `code`; `io` has no counterpart there.
    pub fn code(self) -> &'static str {
        match self {
            Self::NotAModel => "not-a-model",
            Self::ModelCutShort => "model-cut-short",
            Self::ModelNewer => "model-newer",
            Self::ModelDamaged => "model-damaged",
            Self::BadArgument => "bad-argument",
            Self::Io => "io",
        }
    }
}

/// Every error this crate gives.
#[derive(Debug, Clone)]
pub struct Error {
    kind: ErrorKind,
    message: String,
}

impl Error {
    pub(crate) fn new(kind: ErrorKind, message: impl Into<String>) -> Self {
        Self { kind, message: message.into() }
    }

    /// What went wrong.
    pub fn kind(&self) -> ErrorKind {
        self.kind
    }
}

impl fmt::Display for Error {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "kirimoji: {}", self.message)
    }
}

impl std::error::Error for Error {}
