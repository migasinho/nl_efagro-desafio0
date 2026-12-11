// Sobe o servidor do sistema para os testes e2e, mas só depois da trava de segurança.
import { assertBancoLocal } from '../setup/trava-banco-local';

assertBancoLocal(process.env.DATABASE_URL);
await import('../../server');
