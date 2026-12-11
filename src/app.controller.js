class AppController {
  appService;
  constructor(appService) {
    this.appService = appService;
  }
  getHello() {
    return this.appService.getHello();
  }
}

module.exports = { AppController };
