export interface PanelMenuConfig {
  showMore: boolean;
  actionable: boolean;
  blacklist: string[];
}

export interface PanelConfig {
  menu: PanelMenuConfig;
  autoPause: boolean;
}

export interface PanelState {
  moreOpen: boolean;
}
