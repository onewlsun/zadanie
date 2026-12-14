export function authRoutes(loginService) {
  return {
    async login(request) {
      const body = await request.body();
      return loginService.authenticate(body);
    },
  };
}
