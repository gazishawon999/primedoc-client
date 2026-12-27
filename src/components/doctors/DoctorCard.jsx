"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  MapPin,
  Star,
  Wallet,
} from "lucide-react";
import { formatBDTFee, formatDepartmentName } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter } from "@/components/ui/card";

function getInitials(name) {
  return (
    (name || "?")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}



export default function DoctorCard({ doctor }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = doctor.image && !imageFailed;

  return (
    <Card className="flex h-full flex-col transition-shadow hover:shadow-md">
      <CardContent className="flex flex-1 flex-col">
        <div className="flex items-start gap-4">
          {showImage ? (
            // Doctor avatars come from external URLs (ImgBB/Google) whose
            // hosts are not pinned in next.config; a plain img with an
            // initials fallback is the pragmatic choice for catalog lists.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={doctor.image}
              alt=""
              loading="lazy"
              onError={() => setImageFailed(true)}
              className="size-14 shrink-0 rounded-full bg-accent object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex size-14 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-bold text-primary"
            >
              {getInitials(doctor.name)}
            </span>
          )}
          <div className="min-w-0">
            <h3 className="flex items-center gap-1.5 font-semibold">
              <span className="truncate">{doctor.name}</span>
              {doctor.isVerified ? (
                <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Verified doctor" />
              ) : null}
            </h3>
            <p className="mt-0.5 truncate text-sm text-muted-foreground">
              {doctor.specialization}
            </p>
            <Badge variant="secondary" className="mt-2">
              {formatDepartmentName(doctor.department)}
            </Badge>
          </div>
        </div>

        <dl className="mt-5 space-y-2.5 text-sm">
          <div className="flex items-center gap-2">
            <Star
              className="size-4 shrink-0 fill-amber-400 text-amber-400"
              aria-hidden="true"
            />
            {doctor.ratingCount > 0 ? (
              <span>
                <span className="font-semibold">
                  {doctor.averageRating.toFixed(1)}
                </span>{" "}
                <span className="text-muted-foreground">
                  ({doctor.ratingCount} {doctor.ratingCount === 1 ? "review" : "reviews"})
                </span>
              </span>
            ) : (
              <span className="text-muted-foreground">New doctor — no ratings yet</span>
            )}
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Briefcase className="size-4 shrink-0" aria-hidden="true" />
            {doctor.experienceYears} {doctor.experienceYears === 1 ? "year" : "years"} experience
          </div>
          {doctor.location ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <MapPin className="size-4 shrink-0" aria-hidden="true" />
              {doctor.location}
            </div>
          ) : null}
          {doctor.clinicName ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Building2 className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{doctor.clinicName}</span>
            </div>
          ) : null}
        </dl>
      </CardContent>

      <CardFooter className="mt-auto justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
          <Wallet className="size-4" aria-hidden="true" />
          {formatBDTFee(doctor.consultationFee)}
          <span className="text-xs font-normal text-muted-foreground">/ visit</span>
        </span>
        <Link
          href={`/doctors/${doctor.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
          aria-label={`View profile of ${doctor.name}`}
        >
          View profile
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </CardFooter>
    </Card>
  );
}
