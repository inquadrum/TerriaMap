declare namespace LoaderModuleCssNamespace {
  export interface ILoaderModuleCss {
    "loader-ui": string;
    "loader-ui-hide": string;
    loaderUi: string;
    loaderUiHide: string;
  }
}

declare const LoaderModuleCssModule: LoaderModuleCssNamespace.ILoaderModuleCss & {
  /** WARNING: Only available when `css-loader` is used without `style-loader` or `mini-css-extract-plugin` */
  locals: LoaderModuleCssNamespace.ILoaderModuleCss;
};

export = LoaderModuleCssModule;
