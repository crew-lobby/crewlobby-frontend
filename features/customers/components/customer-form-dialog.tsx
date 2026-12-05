"use client";

import { useState } from "react";
import { useFieldArray, useForm, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { isAxiosError } from "axios";
import { Plus, Trash2 } from "lucide-react";

import { LoadingSpinner } from "@/components/loading-spinner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { TimezonePicker } from "@/features/customers/components/timezone-picker";
import {
  createCustomer,
  getCustomerErrorMessage,
  updateCustomer,
} from "@/features/customers/hooks/use-customers";
import {
  customerContractLabels,
  customerStatusLabels,
  customerTypeLabels,
  industryOptions,
  labelFor,
} from "@/features/customers/lib/options";
import {
  customerContractTypeValues,
  customerFormSchema,
  customerStatusValues,
  customerTypeValues,
  emptyCustomerForm,
  type CustomerFormData,
} from "@/features/customers/schemas/customer-schema";
import type { Customer } from "@/features/customers/types/customer";

type CustomerFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When set the dialog edits this customer; otherwise it creates a new one. */
  customer?: Customer | null;
  onSaved: (customer: Customer) => void;
};

function toFormValues(customer?: Customer | null): CustomerFormData {
  if (!customer) return emptyCustomerForm;

  return {
    name: customer.name,
    type: customer.type,
    status: customer.status,
    contractType: customer.contractType,
    industry: customer.industry ?? "",
    description: customer.description ?? "",
    address: customer.address ?? "",
    city: customer.city ?? "",
    state: customer.state ?? "",
    country: customer.country ?? "",
    timezone: customer.timezone ?? "",
    website: customer.website ?? "",
    socialLinks: customer.socialLinks.map((link) => ({ ...link })),
    contacts: customer.contacts.map((contact) => ({
      name: contact.name,
      role: contact.role ?? "",
      email: contact.email ?? "",
      phone: contact.phone ?? "",
      isPrimary: contact.isPrimary,
    })),
  };
}

type EnumSelectProps<T extends string> = {
  control: Control<CustomerFormData>;
  name: "type" | "status" | "contractType";
  label: string;
  options: readonly T[];
  labels: Record<T, string>;
};

function EnumSelect<T extends string>({
  control,
  name,
  label,
  options,
  labels,
}: EnumSelectProps<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Select value={field.value} onValueChange={field.onChange}>
            <FormControl>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option} value={option}>
                  {labels[option]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function CustomerFormDialog({
  open,
  onOpenChange,
  customer,
  onSaved,
}: CustomerFormDialogProps) {
  const isEditing = Boolean(customer);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit customer" : "New customer"}</DialogTitle>
          <DialogDescription>
            All of a client&apos;s information in one place.
          </DialogDescription>
        </DialogHeader>

        {/* Mounted only while open, so every opening starts from fresh values. */}
        {open && (
          <CustomerForm
            customer={customer}
            onCancel={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CustomerForm({
  customer,
  onCancel,
  onSaved,
}: {
  customer?: Customer | null;
  onCancel: () => void;
  onSaved: (customer: Customer) => void;
}) {
  const isEditing = Boolean(customer);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<CustomerFormData>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: toFormValues(customer),
  });

  const contacts = useFieldArray({ control: form.control, name: "contacts" });
  const socialLinks = useFieldArray({
    control: form.control,
    name: "socialLinks",
  });

  function setPrimary(index: number, checked: boolean) {
    contacts.fields.forEach((_, position) => {
      form.setValue(
        `contacts.${position}.isPrimary`,
        position === index ? checked : false,
        { shouldDirty: true },
      );
    });
  }

  async function onSubmit(values: CustomerFormData) {
    setSubmitError(null);

    try {
      const saved = customer
        ? await updateCustomer(customer.id, values)
        : await createCustomer(values);

      onSaved(saved);
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 409) {
        form.setError("name", {
          message: getCustomerErrorMessage(error, "This name is already used."),
        });
        return;
      }

      setSubmitError(
        getCustomerErrorMessage(
          error,
          "We couldn't save this customer. Please check the fields and try again.",
        ),
      );
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-6">
        <section className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Name *</FormLabel>
                <FormControl>
                  <Input placeholder="Acme Corp" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <EnumSelect
            control={form.control}
            name="type"
            label="Type *"
            options={customerTypeValues}
            labels={customerTypeLabels}
          />
          <EnumSelect
            control={form.control}
            name="status"
            label="Status *"
            options={customerStatusValues}
            labels={customerStatusLabels}
          />
          <EnumSelect
            control={form.control}
            name="contractType"
            label="Contract type *"
            options={customerContractTypeValues}
            labels={customerContractLabels}
          />

          <FormField
            control={form.control}
            name="industry"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Industry</FormLabel>
                <FormControl>
                  <Input
                    list="customer-industry-options"
                    placeholder="logistics"
                    {...field}
                  />
                </FormControl>
                <datalist id="customer-industry-options">
                  {industryOptions.map((option) => (
                    <option key={option} value={option}>
                      {labelFor(option)}
                    </option>
                  ))}
                </datalist>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea rows={3} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <h3 className="text-sm font-semibold sm:col-span-2">Location</h3>

          <FormField
            control={form.control}
            name="address"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Address</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="city"
            render={({ field }) => (
              <FormItem>
                <FormLabel>City</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="state"
            render={({ field }) => (
              <FormItem>
                <FormLabel>State</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="country"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Country</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="timezone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Timezone</FormLabel>
                <FormControl>
                  <TimezonePicker value={field.value} onChange={field.onChange} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="website"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Website</FormLabel>
                <FormControl>
                  <Input placeholder="https://acme.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Social links</h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => socialLinks.append({ platform: "", url: "" })}
            >
              <Plus /> Add link
            </Button>
          </div>

          {socialLinks.fields.map((item, index) => (
            <div key={item.id} className="flex items-start gap-2">
              <FormField
                control={form.control}
                name={`socialLinks.${index}.platform`}
                render={({ field }) => (
                  <FormItem className="w-36 shrink-0">
                    <FormControl>
                      <Input
                        placeholder="LinkedIn"
                        aria-label="Platform"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={`socialLinks.${index}.url`}
                render={({ field }) => (
                  <FormItem className="min-w-0 flex-1">
                    <FormControl>
                      <Input
                        placeholder="https://linkedin.com/company/acme"
                        aria-label="URL"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove link"
                onClick={() => socialLinks.remove(index)}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Contacts</h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                contacts.append({
                  name: "",
                  role: "",
                  email: "",
                  phone: "",
                  isPrimary: contacts.fields.length === 0,
                })
              }
            >
              <Plus /> Add contact
            </Button>
          </div>

          {contacts.fields.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No contacts yet. At least one primary contact is recommended.
            </p>
          )}

          {contacts.fields.map((item, index) => (
            <div
              key={item.id}
              className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2"
            >
              <FormField
                control={form.control}
                name={`contacts.${index}.name`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name *</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={`contacts.${index}.role`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={`contacts.${index}.email`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={`contacts.${index}.phone`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
                    <FormControl>
                      <Input type="tel" placeholder="+1 555 123 4567" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex items-center justify-between sm:col-span-2">
                <FormField
                  control={form.control}
                  name={`contacts.${index}.isPrimary`}
                  render={({ field }) => (
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={(event) =>
                          setPrimary(index, event.target.checked)
                        }
                        className="size-4"
                      />
                      Primary contact
                    </label>
                  )}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => contacts.remove(index)}
                >
                  <Trash2 /> Remove
                </Button>
              </div>
            </div>
          ))}
        </section>

        {submitError && (
          <p role="alert" className="text-sm text-destructive">
            {submitError}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? (
              <>
                <LoadingSpinner className="size-4 text-primary-foreground" />
                Saving
              </>
            ) : isEditing ? (
              "Save changes"
            ) : (
              "Create customer"
            )}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
