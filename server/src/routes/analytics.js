import { Router } from "express";
import { getOverview } from "../services/analyticsService.js";

export const analyticsRouter = Router();

analyticsRouter.get("/overview", async (req, res) => {
  res.json(await getOverview());
});
