import { Router, Request, Response } from 'express';
import { files, ExcalidrawFile } from '../../types.js';
import { broadcast } from '../store.js';

export function createFilesRouter(): Router {
  const router = Router();

  router.get('/', (_req: Request, res: Response) => {
    const filesObj: Record<string, ExcalidrawFile> = {};
    files.forEach((f, id) => { filesObj[id] = f; });
    res.json({ files: filesObj });
  });

  router.post('/', (req: Request, res: Response) => {
    const body = req.body;
    const fileList: ExcalidrawFile[] = Array.isArray(body) ? body : (body?.files || []);
    for (const f of fileList) {
      if (f.id && f.dataURL) {
        files.set(f.id, { id: f.id, dataURL: f.dataURL, mimeType: f.mimeType || 'image/png', created: f.created || Date.now() });
      }
    }
    broadcast({ type: 'files_added', files: fileList });
    res.json({ success: true, count: fileList.length });
  });

  router.delete('/:id', (req: Request, res: Response) => {
    const id = req.params.id as string;
    if (files.delete(id)) {
      broadcast({ type: 'file_deleted', fileId: id });
      res.json({ success: true });
    } else {
      res.status(404).json({ success: false, error: `File with ID ${id} not found` });
    }
  });

  return router;
}
