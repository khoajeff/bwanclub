/**
 * BWAN CLUB — Hardened Google Apps Script Guard (Reference Template)
 *
 * IMPORTANT: Because the previous Apps Script Web App URL was exposed in client-side source code,
 * you MUST archive/delete the old deployment and deploy a NEW Web App version with this shared secret check.
 *
 * Setup Steps in Google Apps Script:
 * 1. Open Project Settings -> Script Properties.
 * 2. Add `INTERNAL_API_SECRET` (random 32+ char secret matching `DONATION_APPS_SCRIPT_SECRET` in Vercel).
 * 3. Add `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` in Script Properties (NEVER hardcode in .gs code).
 * 4. Redeploy as a NEW Web App and place the new URL strictly in Vercel env var `DONATION_APPS_SCRIPT_URL`.
 */

function isAuthorizedServerRequest(e) {
  var expectedSecret = PropertiesService.getScriptProperties().getProperty('INTERNAL_API_SECRET');
  if (!expectedSecret) return false;
  var provided = (e && e.parameter && e.parameter.secret) ? String(e.parameter.secret) : '';
  if (provided.length !== expectedSecret.length) return false;

  // Constant-time comparison in Apps Script
  var diff = 0;
  for (var i = 0; i < expectedSecret.length; i++) {
    diff |= expectedSecret.charCodeAt(i) ^ provided.charCodeAt(i);
  }
  return diff === 0;
}

function doGet(e) {
  if (!isAuthorizedServerRequest(e)) {
    return ContentService.createTextOutput(
      JSON.stringify({ status: 'error', message: 'Unauthorized' })
    ).setMimeType(ContentService.MimeType.JSON);
  }

  var action = e.parameter.action || '';
  if (action === 'leaderboard') {
    // Return only sanitized verified rows (time, name, amount, orderCode) — never PII columns
    return ContentService.createTextOutput(
      JSON.stringify({ status: 'success', data: [] })
    ).setMimeType(ContentService.MimeType.JSON);
  }

  return ContentService.createTextOutput(
    JSON.stringify({ status: 'error', message: 'Unsupported action' })
  ).setMimeType(ContentService.MimeType.JSON);
}
