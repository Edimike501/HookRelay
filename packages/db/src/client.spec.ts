import { checkPostgresHealth } from './client';

describe('checkPostgresHealth', () => {
  it('returns "up" when SELECT 1 resolves', async () => {
    const query = jest.fn().mockResolvedValue({ rows: [{ '?column?': 1 }] });
    await expect(checkPostgresHealth({ query })).resolves.toBe('up');
    expect(query).toHaveBeenCalledWith('SELECT 1');
  });

  it('returns "down" when query rejects', async () => {
    const query = jest.fn().mockRejectedValue(new Error('ECONNREFUSED'));
    await expect(checkPostgresHealth({ query })).resolves.toBe('down');
  });
});
