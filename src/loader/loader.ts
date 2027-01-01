import "./loader.css";

let loadingTimerId: ReturnType<typeof setTimeout>;

export function showLoader() {
  loadingTimerId = setTimeout(() => {
    document.body.classList.add("loading");
    document.querySelector<HTMLElement>("#root")!.classList.add("loader");
  }, 100);
}

export function hideLoader() {
  clearTimeout(loadingTimerId);
  document.body.classList.remove("loading");
  document.querySelector<HTMLElement>("#root")!.classList.remove("loader");
}
