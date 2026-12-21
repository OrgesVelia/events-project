import { Router } from 'express';

export function reportsRouter({ reportStore }) {
  const router = Router();

  router.get('/booking-pipeline', async (req, res) => {
    res.json(await reportStore.bookingPipeline());
  });

  return router;
}