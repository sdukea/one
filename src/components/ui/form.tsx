"use client";

import {
  createContext, startTransition, useActionState, useContext, useEffect, useId, useRef,
  type ComponentProps, type ReactNode, type SubmitEvent,
} from "react";
import { CircleAlert } from "lucide-react";
import { idle, type ActionState } from "@/lib/action-state";
import { cn } from "@/lib/cn";
import { Button } from "./button";

const FormContext = createContext<{ state: ActionState; pending: boolean }>({ state: idle, pending: false });
export const useFormState = () => useContext(FormContext);

type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;

interface ActionFormProps extends Omit<ComponentProps<"form">, "action" | "onError"> {
  action: Action;
  onSuccess?: (state: ActionState) => void;
  onFailure?: (state: ActionState) => void;
  resetOnSuccess?: boolean;
  /** Hide the form-level message when the caller shows its own. */
  quiet?: boolean;
  children: ReactNode;
}

/**
 * Connects a form to a server action.
 *
 * React resets uncontrolled fields after a form action finishes, even when it failed,
 * which would throw away somebody's paragraph because the date was wrong. Dispatching
 * from onSubmit avoids the reset. `action` stays set so the form works before hydration.
 */
export function ActionForm({
  action, onSuccess, onFailure, resetOnSuccess, quiet, children, className, onSubmit, ...props
}: ActionFormProps) {
  const [state, dispatch, pending] = useActionState(action, idle);
  const ref = useRef<HTMLFormElement>(null);
  const callbacks = useRef({ onSuccess, onFailure });
  useEffect(() => {
    callbacks.current = { onSuccess, onFailure };
  });

  useEffect(() => {
    if (state.status === "success") {
      if (resetOnSuccess) ref.current?.reset();
      callbacks.current.onSuccess?.(state);
    } else if (state.status === "error") {
      callbacks.current.onFailure?.(state);
      ref.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus();
    }
  }, [state, resetOnSuccess]);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    onSubmit?.(event);
    if (event.defaultPrevented) return;
    event.preventDefault();
    if (pending) return;
    const { submitter } = event;
    const data = new FormData(event.currentTarget, submitter);
    startTransition(() => dispatch(data));
  }

  return (
    <FormContext value={{ state, pending }}>
      <form ref={ref} action={dispatch} onSubmit={handleSubmit} className={className} {...props}>
        {children}
        {!quiet && <FormMessage />}
      </form>
    </FormContext>
  );
}

export function FormMessage({ className }: { className?: string }) {
  const { state, pending } = useFormState();
  const show = !pending && state.message;
  return (
    <p
      role={state.status === "error" ? "alert" : "status"}
      className={cn("text-sm", state.status === "error" ? "text-danger" : "text-muted", show ? "swap" : "sr-only", className)}
    >
      {show ? state.message : ""}
    </p>
  );
}

interface FieldProps {
  name: string;
  label: string;
  hint?: ReactNode;
  optional?: boolean;
  className?: string;
}

function useField(name: string, hint: unknown) {
  const id = useId();
  const { state } = useFormState();
  const error = state.fieldErrors?.[name]?.[0];
  const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ");
  return { id, error, aria: { id, name, "aria-invalid": Boolean(error), "aria-describedby": describedBy || undefined } };
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return <p id={id} className="swap flex items-start gap-1.5 text-sm text-danger"><CircleAlert aria-hidden className="mt-0.75 size-3.5 shrink-0" />{children}</p>;
}

function FieldFrame({ id, label, hint, optional, error, className, children }: Omit<FieldProps, "name"> & { id: string; error?: string; children: ReactNode }) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <label htmlFor={id} className="font-medium">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {hint && <p id={`${id}-hint`} className="text-sm text-muted">{hint}</p>}
      {children}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

export function TextField({ name, label, hint, optional, className, ...input }: FieldProps & Omit<ComponentProps<"input">, "name">) {
  const f = useField(name, hint);
  return (
    <FieldFrame id={f.id} {...{ label, hint, optional, className }} error={f.error}>
      <input {...input} {...f.aria} className="control" />
    </FieldFrame>
  );
}

export function TextArea({ name, label, hint, optional, className, rows = 3, ...input }: FieldProps & Omit<ComponentProps<"textarea">, "name">) {
  const f = useField(name, hint);
  return (
    <FieldFrame id={f.id} {...{ label, hint, optional, className }} error={f.error}>
      <textarea {...input} rows={rows} {...f.aria} className="control field-sizing-content min-h-20" />
    </FieldFrame>
  );
}

export function SelectField({ name, label, hint, optional, className, children, ...input }: FieldProps & Omit<ComponentProps<"select">, "name">) {
  const f = useField(name, hint);
  return (
    <FieldFrame id={f.id} {...{ label, hint, optional, className }} error={f.error}>
      <select {...input} {...f.aria} className="control control-select h-11">{children}</select>
    </FieldFrame>
  );
}

export function CheckField({ name, label, hint, className, ...input }: FieldProps & Omit<ComponentProps<"input">, "name" | "type">) {
  const f = useField(name, hint);
  return (
    <div className={cn("grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3", className)}>
      <input type="checkbox" {...input} {...f.aria} className="choice tick mt-0.75 size-5 rounded-[6px]" />
      <label htmlFor={f.id} className="font-medium">{label}</label>
      {hint && <p id={`${f.id}-hint`} className="col-start-2 text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function RadioGroup({ name, legend, options, defaultValue, onChange, columns }: {
  name: string;
  legend: string;
  options: readonly { value: string; label: string }[];
  defaultValue?: string;
  onChange?: (value: string) => void;
  columns?: boolean;
}) {
  const f = useField(name, undefined);
  return (
    <fieldset className="grid gap-2" aria-describedby={f.error ? `${f.id}-error` : undefined}>
      <legend className="mb-2 font-medium">{legend}</legend>
      <div className={cn("grid gap-2", columns && "grid-flow-col auto-cols-fr")}>
        {options.map((o) => (
          <label
            key={o.value}
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-control border border-line bg-raised px-3.5 py-2 transition-colors duration-150 hover:border-line-strong has-checked:border-ink has-checked:font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
          >
            <input
              type="radio" name={name} value={o.value} required defaultChecked={o.value === defaultValue}
              onChange={onChange && (() => onChange(o.value))}
              data-invalid={f.error ? true : undefined}
              className="choice size-4.5 rounded-full checked:shadow-[inset_0_0_0_0.3rem_var(--ink)] focus-visible:outline-none"
            />
            {o.label}
          </label>
        ))}
      </div>
      {f.error && <FieldError id={`${f.id}-error`}>{f.error}</FieldError>}
    </fieldset>
  );
}

export function SubmitButton({ children, pendingLabel, ...props }: ComponentProps<typeof Button> & { pendingLabel?: string }) {
  const { pending } = useFormState();
  return (
    <Button type="submit" aria-disabled={pending || undefined} data-pending={pending || undefined} {...props}>
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
  );
}
