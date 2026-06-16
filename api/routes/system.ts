import { Router, type Request, type Response } from 'express'

const router = Router()

router.get('/health', (_req: Request, res: Response): void => {
  res.status(200).json({ ok: true })
})

router.get('/config', (_req: Request, res: Response): void => {
  res.status(200).json({
    callTimeoutSeconds: 180,
    maxSkipCount: 3,
    globalCommissionRate: 0.15,
  })
})

export default router
