class StreamResponse {
  stream;
  options;
  constructor(stream, options) {
    this.stream = stream;
    this.options = options;
  }
}

module.exports = { StreamResponse };
