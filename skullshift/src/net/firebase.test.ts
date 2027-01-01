import { describe, expect, it } from 'vitest';
import { storeErrorKind } from './firebase';

const err = (message: string, code?: string) => Object.assign(new Error(message), code ? { code } : {});

describe('motivo dos erros do Firebase', () => {
  it('separa falta de internet, servidor mudo, limite, configuração e recusa das regras', () => {
    expect(storeErrorKind(err('Firebase: Error', 'auth/network-request-failed'))).toBe('offline');
    expect(storeErrorKind(err('disconnect'))).toBe('offline');
    expect(storeErrorKind(err('server-timeout'))).toBe('server');
    expect(storeErrorKind(err('Firebase: Error', 'auth/too-many-requests'))).toBe('quota');
    expect(storeErrorKind(err('Firebase: Error', 'auth/admin-restricted-operation'))).toBe('setup');
    expect(storeErrorKind(err('Firebase: Error', 'auth/api-key-not-valid.-please-pass-a-valid-api-key.'))).toBe('setup');
    expect(storeErrorKind(err('PERMISSION_DENIED: Permission denied', 'PERMISSION_DENIED'))).toBe('refused');
    expect(storeErrorKind(err('permission_denied at /rooms/X: Client does not have permission'))).toBe('refused');
  });
});
