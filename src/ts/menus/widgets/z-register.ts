import { WidgetRegistry } from "@core/registries";
import { ButtonWidget } from "./button";
import { ColorWidget } from "./color";
import { DragSelectWidget } from "./dragSelect";
import { GroupWidget } from "./group";
import { InputWidget } from "./input";
import { LimitsWidget } from "./limits";
import { RangeWidget } from "./range";
import { SelectWidget } from "./select";
import { ToggleWidget } from "./toggle";

for (const Widget of [
  // Random Order
  GroupWidget,
  ButtonWidget,
  ColorWidget,
  ToggleWidget,
  InputWidget,
  LimitsWidget,
  RangeWidget,
  SelectWidget,
  DragSelectWidget,
])
  WidgetRegistry.register(Widget);
