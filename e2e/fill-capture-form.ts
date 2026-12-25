import type {Locator} from '@playwright/test'

export async function fillCaptureForm(
  form: Locator,
  {
    title,
    coreStatement,
    ideaType = 'Software'
  }: {title: string; coreStatement: string; ideaType?: string}
): Promise<void> {
  await form.getByLabel('Title', {exact: true}).fill(title)
  await form.getByLabel('Core Statement', {exact: true}).fill(coreStatement)
  await form.getByRole('radio', {name: ideaType, exact: true}).check()
}
