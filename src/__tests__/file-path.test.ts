import { describe, it, expect } from 'vitest';
import { sanitizeFilePath } from '../utils/file-path.js';
import path from 'path';
import os from 'os';

describe('sanitizeFilePath', () => {
  it('should resolve a valid path within the allowed directory', () => {
    const cwd = process.cwd();
    const valid = path.join(cwd, 'output', 'test.png');
    expect(sanitizeFilePath(valid)).toBe(path.resolve(valid));
  });

  it('should throw on path traversal attempt', () => {
    expect(() => sanitizeFilePath('/etc/passwd')).toThrow(/Path traversal blocked/);
  });

  it('should throw on parent directory traversal', () => {
    expect(() => sanitizeFilePath('../outside')).toThrow(/Path traversal blocked/);
  });

  it('should allow the allowed directory itself', () => {
    const cwd = process.cwd();
    expect(sanitizeFilePath(cwd)).toBe(path.resolve(cwd));
  });

  it('should resolve relative paths within allowed directory', () => {
    const relative = 'test-output.excalidraw';
    const resolved = sanitizeFilePath(relative);
    expect(resolved).toBe(path.resolve(relative));
  });
});
