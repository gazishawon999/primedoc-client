"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Mail, MapPin, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import Reveal from "@/components/shared/Reveal";
import Container from "@/components/layout/Container";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be 100 characters or fewer"),
  email: z.string().trim().email("Enter a valid email address").max(254, "Email is too long"),
  subject: z.string().trim().min(1, "Subject is required").max(200, "Subject must be 200 characters or fewer"),
  message: z.string().trim().min(1, "Message is required").max(2000, "Message must be 2000 characters or fewer"),
});

export default function ContactPage() {
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", subject: "", message: "" },
  });

  const onSubmit = async (values) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const response = await api.post("/contact/tickets", {
        name: values.name.trim(),
        email: values.email.trim(),
        subject: values.subject.trim(),
        message: values.message.trim(),
      });
      const ticketId = response?.data?.data?.ticketId;
      toast.success(ticketId ? `Support ticket submitted. Reference: ${ticketId}` : "Support ticket submitted. We will get back to you.");
      reset();
    } catch (err) {
      const msg = err?.response?.data?.message || "Could not submit your message. Please try again.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-16 sm:py-24">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold tracking-widest text-primary uppercase">Contact</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">We are here to help</h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
            Send us a message and our team will get back to you. This form is
            for support only — it is not an emergency response channel.
          </p>
        </Reveal>

        <div className="mx-auto mt-12 grid max-w-5xl gap-8 lg:grid-cols-[1.2fr_1fr]">
          <Reveal>
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5 rounded-2xl border bg-card p-6 sm:p-8">
              <div>
                <Label htmlFor="contact-name">Name *</Label>
                <Input id="contact-name" disabled={submitting} className="mt-1.5" {...register("name")} />
                {errors.name ? <p role="alert" className="mt-1.5 text-sm text-destructive">{errors.name.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="contact-email">Email *</Label>
                <Input id="contact-email" type="email" disabled={submitting} className="mt-1.5" {...register("email")} />
                {errors.email ? <p role="alert" className="mt-1.5 text-sm text-destructive">{errors.email.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="contact-subject">Subject *</Label>
                <Input id="contact-subject" disabled={submitting} className="mt-1.5" {...register("subject")} />
                {errors.subject ? <p role="alert" className="mt-1.5 text-sm text-destructive">{errors.subject.message}</p> : null}
              </div>
              <div>
                <Label htmlFor="contact-message">Message *</Label>
                <Textarea id="contact-message" rows={5} disabled={submitting} className="mt-1.5" {...register("message")} />
                {errors.message ? <p role="alert" className="mt-1.5 text-sm text-destructive">{errors.message.message}</p> : null}
              </div>
              <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
                {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
                {submitting ? "Sending…" : "Send message"}
              </Button>
            </form>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="space-y-5">
              <div className="rounded-2xl border bg-card p-6">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-primary">
                  <Mail className="size-6" aria-hidden="true" />
                </span>
                <h2 className="mt-5 text-lg font-semibold">Email us</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  For support questions and feedback, reach the PrimeDoc team by email.
                </p>
                <a href="mailto:support@primedoc.com" className="mt-4 inline-block font-semibold text-primary hover:text-primary/80">
                  support@primedoc.com
                </a>
              </div>

              <div className="rounded-2xl border bg-card p-6">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-primary">
                  <MapPin className="size-6" aria-hidden="true" />
                </span>
                <h2 className="mt-5 text-lg font-semibold">PrimeDoc office</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Visit us at our office in Mirpur, Dhaka.
                </p>
                <p className="mt-4 text-sm font-medium text-foreground">
                  218/1/E Salimuddin Market, Paikpara, Mirpur 1, Dhaka, Bangladesh
                </p>
                <a
                  href="https://www.google.com/maps/dir/?api=1&destination=Q9W5%2B3M%20Dhaka"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-block font-semibold text-primary hover:text-primary/80"
                >
                  Get Directions
                </a>
              </div>

              <div className="overflow-hidden rounded-2xl border bg-card">
                <iframe
                  title="PrimeDoc office location map"
                  src="https://www.google.com/maps?q=Q9W5%2B3M%20Dhaka&output=embed"
                  className="h-72 w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>

              <div className="rounded-xl bg-amber-50 px-5 py-4 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <div className="flex items-start gap-2">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <p className="leading-relaxed">
                    Bangladesh National Emergency Service: <strong>999</strong>
                    (Police, Fire Service, and Ambulance). This is the national
                    emergency service — it is not a PrimeDoc support hotline.
                    PrimeDoc does not provide emergency medical services.
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-muted/50 px-5 py-4 text-sm text-muted-foreground">
                <div className="flex items-start gap-2">
                  <Mail className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <p className="leading-relaxed">
                    This contact form is for support questions only. It is not an
                    emergency response channel. For immediate life-threatening
                    emergencies, call 999 or go to the nearest emergency
                    department.
                  </p>
                </div>
              </div>

            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
