"use client";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CUSTOM_MODEL_VALUE,
  type ModelPresetItem,
} from "@/lib/openRouterModels";
import { cn } from "@/lib/utils";

export type OpenRouterPresetGroup = {
  heading: string;
  items: ModelPresetItem[];
};

interface OpenRouterModelPickerProps {
  idPrefix: string;
  label?: string;
  /** Model id used when preset is Custom but the field is empty */
  fallbackModelId: string;
  groups: OpenRouterPresetGroup[];
  selection: string;
  customValue: string;
  onSelectionChange: (presetOrCustom: string) => void;
  onCustomValueChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
}

export function OpenRouterModelPicker({
  idPrefix,
  label = "Model",
  fallbackModelId,
  groups,
  selection,
  customValue,
  onSelectionChange,
  onCustomValueChange,
  className,
  disabled,
}: OpenRouterModelPickerProps) {
  const showCustom = selection === CUSTOM_MODEL_VALUE;
  const effectiveModel =
    showCustom && customValue.trim()
      ? customValue.trim()
      : selection === CUSTOM_MODEL_VALUE
        ? fallbackModelId
        : selection;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <Label htmlFor={`${idPrefix}-model`} className="text-xs font-medium text-muted-foreground">
          {label}
        </Label>
        <span
          className="hidden font-mono text-[10px] text-muted-foreground/80 sm:block sm:max-w-[240px] sm:truncate"
          title={effectiveModel}
        >
          {effectiveModel}
        </span>
      </div>
      <Select value={selection} onValueChange={onSelectionChange} disabled={disabled}>
        <SelectTrigger id={`${idPrefix}-model`} className="h-9 rounded-xl border-border/70 bg-background/80 text-left text-sm">
          <SelectValue placeholder="Choose a model" />
        </SelectTrigger>
        <SelectContent className="max-h-[min(70vh,28rem)]">
          {groups.map((g) => (
            <SelectGroup key={g.heading}>
              <SelectLabel className="px-2 py-1.5 text-[11px] font-medium text-muted-foreground">
                {g.heading}
              </SelectLabel>
              {g.items.map((p) => (
                <SelectItem key={p.id} value={p.id} textValue={p.label}>
                  <span className="flex flex-col gap-0.5 py-0.5">
                    <span>{p.label}</span>
                    {p.hint ? <span className="text-[11px] font-normal text-muted-foreground">{p.hint}</span> : null}
                  </span>
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
          <SelectGroup>
            <SelectItem value={CUSTOM_MODEL_VALUE}>Custom model…</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
      {showCustom ? (
        <Input
          id={`${idPrefix}-custom`}
          placeholder="openrouter.ai model id"
          value={customValue}
          onChange={(e) => onCustomValueChange(e.target.value)}
          disabled={disabled}
          className="h-9 rounded-xl border-border/70 bg-background/80 font-mono text-xs"
          autoComplete="off"
          spellCheck={false}
        />
      ) : null}
    </div>
  );
}
