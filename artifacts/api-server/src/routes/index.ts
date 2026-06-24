import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import applicationsRouter from "./applications.js";
import telegramRouter from "./telegram.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/applications", applicationsRouter);
router.use("/telegram", telegramRouter);

export default router;
