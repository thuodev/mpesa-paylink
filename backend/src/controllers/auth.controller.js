import * as authService from "../services/auth.service.js";

export const register = async (req, res) => {
  const result = await authService.register(req.validated.body);
  res.status(201).json(result);
};

export const login = async (req, res) => {
  const result = await authService.login(req.validated.body);
  res.json(result);
};

// req.userId is set by the auth middleware, which we write next
export const me = async (req, res) => {
  const user = await authService.getMe(req.userId);
  res.json({ user });
};
