/**
 * MindGuard Content Script
 *
 * Injected into every webpage.
 * Responds to EXTRACT_CONTENT messages from the background worker.
 */

/**
 * Extract meaningful visible text from the page.
 * Excludes scripts, styles, nav, footers, and hidden elements.
 */
function extractPageContent() {
  const EXCLUDED_TAGS = new Set(["SCRIPT", "STYLE", "NAV", "FOOTER", "HEADER", "NOSCRIPT", "SVG"]);

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (EXCLUDED_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;

        // Skip hidden elements
        const style = window.getComputedStyle(parent);
        if (style.display === "none" || style.visibility === "hidden") {
          return NodeFilter.FILTER_REJECT;
        }

        const text = node.textContent.trim();
        if (text.length < 3) return NodeFilter.FILTER_SKIP;
        return NodeFilter.FILTER_ACCEPT;
      },
    }
  );

  const parts = [];
  let node;
  while ((node = walker.nextNode())) {
    parts.push(node.textContent.trim());
    if (parts.join(" ").length > 5000) break; // cap early
  }

  return parts.join(" ").replace(/\s+/g, " ").slice(0, 5000);
}

// Listen for messages from background service worker
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "EXTRACT_CONTENT") {
    const content = extractPageContent();
    sendResponse({ content, url: window.location.href });
  }
  return true; // keep message channel open
});
