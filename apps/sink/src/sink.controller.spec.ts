import 'reflect-metadata';
import { SinkController } from './sink.controller';

describe('SinkController', () => {
  it('returns ok health payload', () => {
    const controller = new SinkController();
    expect(controller.getHealth()).toEqual({ status: 'ok', service: 'sink' });
  });
});
