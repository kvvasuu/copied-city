const link = (url: string) => () => {
  window.open(url, "_blank", "noopener,noreferrer");
};

export const openRepository = link("https://github.com/kvvasuu/copied-city");
export const openPmndrs = link("https://github.com/pmndrs");
