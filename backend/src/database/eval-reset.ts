import { Logger } from '@nestjs/common';
import { runEvaluationSeed } from './eval-seed';

const logger = new Logger('EvaluationReset');

function parseDateArg(): Date {
  const arg = process.argv.find((a) => a.startsWith('--date='));
  const raw = arg ? arg.slice('--date='.length).trim() : '';
  if (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return new Date(`${raw}T00:00:00.000Z`);
  }
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

runEvaluationSeed(parseDateArg())
  .then(() => {
    logger.log('Evaluation database reset completed.');
  })
  .catch((err) => {
    logger.error('Evaluation reset failed', err);
    process.exit(1);
  });
