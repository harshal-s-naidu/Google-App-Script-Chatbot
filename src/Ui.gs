/**
 * Ui.gs
 * 
 * Handles serving the web app HTML.
 */

function doGet(e) {
  return HtmlService.createTemplateFromFile('src/index')
      .evaluate()
      .setTitle('GAS LLM Chat')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Inclusion helper for CSS/JS files.
 * In a real GAS project, naming might require mapping 'src/app.css' to 'src-app-css' 
 * or just 'app.css' if files are flattened during push.
 * We will assume the file name in GAS matches the file name in the repo structure for simplicity here,
 * or that the user's deployment tool handles it.
 * Standard GAS practice: "app.css.html" -> include('app.css')
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}
