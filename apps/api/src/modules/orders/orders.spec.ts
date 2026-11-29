import { canTransitionOrderStatus, OrderStatus } from '@pradhans-cafe/shared-types';
import {
  hashPassword,
  verifyHmacSha256Hex,
  verifyPassword,
} from '../../common/crypto.util';
import { createHmac } from 'node:crypto';

describe('Order State Machine & Crypto Utilities (Unit)', () => {
  it('allows valid order lifecycle progression', () => {
    expect(canTransitionOrderStatus(OrderStatus.PENDING_PAYMENT, OrderStatus.PLACED)).toBe(true);
    expect(canTransitionOrderStatus(OrderStatus.PLACED, OrderStatus.ACCEPTED)).toBe(true);
    expect(canTransitionOrderStatus(OrderStatus.ACCEPTED, OrderStatus.PREPARING)).toBe(true);
    expect(canTransitionOrderStatus(OrderStatus.PREPARING, OrderStatus.READY)).toBe(true);
    expect(canTransitionOrderStatus(OrderStatus.READY, OrderStatus.COMPLETED)).toBe(true);
  });

  it('rejects illegal backward or skipped order transitions', () => {
    expect(canTransitionOrderStatus(OrderStatus.COMPLETED, OrderStatus.PREPARING)).toBe(false);
    expect(canTransitionOrderStatus(OrderStatus.PENDING_PAYMENT, OrderStatus.COMPLETED)).toBe(false);
    expect(canTransitionOrderStatus(OrderStatus.CANCELLED, OrderStatus.PLACED)).toBe(false);
  });

  it('hashes and verifies passwords with scrypt timing-safe comparison', () => {
    const hash = hashPassword('StrongEspresso!2026');
    expect(verifyPassword('StrongEspresso!2026', hash)).toBe(true);
    expect(verifyPassword('WrongPassword', hash)).toBe(false);
  });

  it('verifies HMAC-SHA256 webhook signatures strictly', () => {
    const secret = 'webhook_secret_key';
    const body = '{"event":"payment.captured"}';
    const sig = createHmac('sha256', secret).update(body).digest('hex');
    expect(verifyHmacSha256Hex(body, secret, sig)).toBe(true);
    expect(verifyHmacSha256Hex(body, secret, sig.replace(/^./, '0'))).toBe(false);
  });
});
