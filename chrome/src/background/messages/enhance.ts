import type { PlasmoMessaging } from "@plasmohq/messaging"
import { Storage } from "@plasmohq/storage"

import { callGemini, DEFAULT_MODEL } from "~lib/gemini"

const storage = new Storage()

export type EnhanceRequest = {
  text: string
  platform: string
}

export type EnhanceResponse = {
  result?: string
  error?: string
}

const handler: PlasmoMessaging.MessageHandler<EnhanceRequest, EnhanceResponse> = async (
  req,
  res
) => {
  try {
    const { text, platform } = req.body

    const apiKey =
      (await storage.get<string>("geminiApiKey")) ||
      process.env.PLASMO_PUBLIC_GEMINI_API_KEY

    if (!apiKey) {
      res.send({
        error: "No Gemini API key set. Open the extension's options page to add one."
      })
      return
    }

    const model = (await storage.get<string>("geminiModel")) || DEFAULT_MODEL
    const result = await callGemini(apiKey, model, text, platform)

    res.send({ result })
  } catch (err) {
    res.send({
      error: err instanceof Error ? err.message : "Unknown error enhancing prompt."
    })
  }
}

export default handler
