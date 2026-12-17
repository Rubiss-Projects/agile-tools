import { expect, test } from '@playwright/test';
import { getAppBranding, getBrandingCss } from '../../apps/web/src/server/branding';

test('the preview uses the secondary brand color for on-hold bars and the legend', async ({ page }) => {
  const branding = getAppBranding({
    APP_BRAND_SECONDARY_COLOR: '#008080',
    APP_BRAND_SECONDARY_COLOR_DARK: '#ffcc00',
  });

  await page.goto('/');
  await page.addStyleTag({ content: getBrandingCss(branding) });
  const preview = page.getByRole('group', { name: 'Demo board preview' });
  const hold = preview.locator('.story-hold').first();
  const legend = preview.getByText('On hold', { exact: true });

  for (const [theme, color] of [
    ['Light', /rgb\(0, 128, 128\)/],
    ['Dark', /rgb\(255, 204, 0\)/],
  ] as const) {
    await page.getByRole('button', { name: `${theme} theme` }).click();
    await expect(hold).toHaveCSS('background-image', color);
    await expect(legend).toHaveCSS('background-image', color, { pseudo: 'before' });
  }
});
