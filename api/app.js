import express from 'express';
import { requestLogger } from './middleware/request-logger.js';
import { notFound } from './middleware/not-found.js';
import { cors } from './middleware/cors.js';
import { errorHandler } from './middleware/error-handler.js';
import { clientsRouter } from './routes/clients.js';
import { plannersRouter} from './routes/planners.js';
import { bookingsRouter } from './routes/booking.js';
import { reportsRouter } from './routes/reports.js';


export function createApp({ clientStore, plannerStore, bookingStore, reportStore }) {
  
  const app = express();
  
  app.use(cors);
  app.use(express.json());
  app.use(requestLogger);
  


  app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // every route in engagementsRouter starts with /engagements
  app.use('/clients', clientsRouter({ clientStore, plannerStore, bookingStore }));
  app.use('/planners', plannersRouter({ plannerStore }));
  app.use('/bookings', bookingsRouter({ bookingStore }));
  app.use('/reports', reportsRouter({ reportStore }));

  // app.use(errorHandler);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
