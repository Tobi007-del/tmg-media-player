import { TemporalConsoleConfig } from "sia-reactor/adapters/vanilla";
import { TemporalConfig as ReactorTemporalConfig } from "sia-reactor/modules";

export interface TemporalConfig {
  module: ReactorTemporalConfig<any>;
  consoles: {
    disabled: boolean;
    main: Partial<TemporalConsoleConfig>;
    ai: Partial<TemporalConsoleConfig>;
  };
  persist: boolean;
}
