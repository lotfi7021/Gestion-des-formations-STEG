import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Loader2, Save, User as UserIcon } from "lucide-react";
import { updateProfile, type User } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/errors";
import { profileSchema, type ProfileData } from "@/lib/validations";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type ProfileFormProps = {
  user: User;
  roleLabel: string;
  onUpdated: (values: ProfileData) => void;
};

export function ProfileForm({ user, roleLabel, onUpdated }: ProfileFormProps) {
  const form = useForm<ProfileData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: user.username,
      nom: user.nom ?? "",
      prenom: user.prenom ?? "",
      telephone: user.telephone ?? "",
    },
  });

  const mutation = useMutation({
    mutationFn: (values: ProfileData) =>
      updateProfile({
        username: values.username,
        nom: values.nom || undefined,
        prenom: values.prenom || undefined,
        telephone: values.telephone || undefined,
      }),
    onSuccess: (_data, values) => {
      onUpdated(values);
      form.reset(values);
    },
    onError: (error) => form.setError("root", { message: getErrorMessage(error) }),
  });

  const onSubmit = form.handleSubmit((values) => mutation.mutate(values));

  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]">
      <div className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-primary">
          <UserIcon className="h-4 w-4" />
        </span>
        <div>
          <h2 className="font-display text-lg font-bold">Informations du compte</h2>
          <p className="text-xs text-muted-foreground">
            Mettez à jour vos informations personnelles.
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="nom"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nom</FormLabel>
                  <FormControl>
                    <Input placeholder="ex : Martin" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="prenom"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Prénom</FormLabel>
                  <FormControl>
                    <Input placeholder="ex : Sophie" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="username"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nom d'utilisateur</FormLabel>
                <FormControl>
                  <Input placeholder={user.username || "ex : jean.dupont"} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="telephone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Téléphone</FormLabel>
                <FormControl>
                  <Input placeholder="+216XXXXXXXX" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span className="text-xs font-semibold text-foreground">Email</span>
              <Input value={user.email} disabled className="mt-2 opacity-60" />
              <p className="mt-1 text-xs text-muted-foreground">L'email ne peut pas être modifié</p>
            </div>
            <div>
              <span className="text-xs font-semibold text-foreground">Rôle</span>
              <Input value={roleLabel} disabled className="mt-2 opacity-60" />
            </div>
          </div>

          {form.formState.errors.root && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {form.formState.errors.root.message}
            </p>
          )}
          {mutation.isSuccess && (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
              Profil mis à jour
            </p>
          )}

          <Button type="submit" variant="brand" disabled={mutation.isPending}>
            {mutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Enregistrer
          </Button>
        </form>
      </Form>
    </section>
  );
}
