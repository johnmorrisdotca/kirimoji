class KirimojiError(ValueError):
    """What went wrong: ``code`` says which, so that a wrong model is told from a wrong argument.

    The codes are those of the TypeScript version: ``not-a-model``, ``model-cut-short``, ``model-newer``,
    ``model-damaged`` and ``bad-argument``; ``io`` for a file that could not be read.
    """

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
