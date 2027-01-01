/** Reads DSH's shared model catalog for the panel and the models context resource. */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-api-settings-controller'
import type { ModelCatalog } from '@deepseek-ai/dsh-api-settings-controller/types'

/** DSH's Host model catalog, or a clear error when this profile does not mount the settings controller that serves it. */
export async function modelCatalog(ctx: Context): Promise<ModelCatalog> {
  const controller = ctx.get('modelController')
  if (!controller) throw new Error('DSH does not provide the model catalog (modelController) in this profile')
  return controller.catalog()
}
