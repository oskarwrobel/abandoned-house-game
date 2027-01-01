type Attributes = Record<string, string | number>;

export function html<K extends keyof HTMLElementTagNameMap>(name: K, attributes: Attributes = {}, text = "") {
  const element = document.createElement(name);
  setAttributes(element, attributes);
  element.textContent = text;
  return element;
}

export function svg<K extends keyof SVGElementTagNameMap>(name: K, attributes: Attributes = {}, text = "") {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  setAttributes(element, attributes);
  element.textContent = text;
  return element;
}

function setAttributes(element: Element, attributes: Attributes) {
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, String(value));
  }
}

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
