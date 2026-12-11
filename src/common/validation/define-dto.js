function defineDto(name, fields, options = {}) {
  const Base = options.extends ?? class {};
  class Input extends Base {
    constructor() {
      super();
      Object.assign(this, options.defaults ?? {});
    }
  }

  Object.defineProperty(Input, 'name', { value: name });
  for (const [field, rules] of Object.entries(fields)) {
    for (const rule of [...rules].reverse()) rule(Input.prototype, field);
  }
  return Input;
}

module.exports = { defineDto };
