class FileResponse {
  buffer;
  options;
  constructor(buffer, options) {
    this.buffer = buffer;
    this.options = options;
  }
}

module.exports = { FileResponse };
