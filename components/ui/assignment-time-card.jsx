"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Clock,
  Users,
  DollarSign,
  IndianRupee,
  FileText,
  Calendar,
  MapPin,
  Play,
  Square,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Download,
  Edit,
  Eye,
} from "lucide-react";
import { TimeTrackingForm } from "./time-tracking-form";
import { UpiPayDialog } from "./upi-pay-dialog";
import { DateChip, InfoChip, StatusPill } from "./tl-kit";
import { generateProfessionalWageSlip } from "@/utils/pdfWageSlipGenerator";
import { generateSimpleWageSlip } from "@/utils/simplePdfGenerator";

export default function AssignmentTimeCard({
  assignment,
  onTimeUpdate,
  onStatusUpdate,
}) {
  const [showTimeModal, setShowTimeModal] = useState(false);
  const [showPay, setShowPay] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const getStatusVariant = (status) => {
    switch (status) {
      case "assigned":
        return "outline";
      case "completed":
        return "default";
      case "paid":
        return "default";
      default:
        return "outline";
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "assigned":
        return "text-blue-700 bg-blue-50 border-blue-200";
      case "completed":
        return "text-green-700 bg-green-50 border-green-200";
      case "paid":
        return "text-purple-700 bg-purple-50 border-purple-200";
      default:
        return "text-gray-700 bg-gray-50 border-gray-200";
    }
  };

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (error) {
      return "Invalid Date";
    }
  };

  const handleTimeSubmit = async (updatedAssignment) => {
    const wasLogged = assignment.entryTime && assignment.exitTime;
    const merged = {
      ...assignment,
      ...updatedAssignment,
      teamLeader: { ...(assignment.teamLeader || {}), ...(updatedAssignment?.teamLeader || {}) },
      events: updatedAssignment?.events || assignment.events,
    };
    onTimeUpdate(merged);
    setShowTimeModal(false);
    if (!wasLogged && merged.status !== "paid") setShowPay(true);
  };

  const handleGeneratePDF = async () => {
    setLoading(true);
    setError("");

    try {
      // Try professional generator first, fallback to simple generator
      try {
        await generateProfessionalWageSlip(assignment);
      } catch (professionalError) {
        console.warn(
          "Professional PDF generator failed, using simple generator:",
          professionalError
        );
        await generateSimpleWageSlip(assignment);
      }
    } catch (err) {
      console.error("Error generating PDF:", err);
      setError("Failed to generate PDF. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsPaid = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/assignments/${assignment.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "paid" }),
      });

      if (!response.ok) {
        throw new Error("Failed to update status");
      }

      onStatusUpdate(assignment.id, "paid");
    } catch (err) {
      console.error("Error updating status:", err);
      setError("Failed to update status. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const ev = assignment.events || assignment.event || {};
  const title = ev.title || assignment.eventTitle || "Event";
  const eventDate = ev.eventDate || assignment.eventDate;
  const hours = Number(assignment.actualHours || assignment.assignedHours) || 0;
  const ot = hours > 7 ? hours - 7 : 0;
  const hhmm = (t) => new Date(t).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  const logged = assignment.entryTime && assignment.exitTime;
  const wage = Number(assignment.totalWage) || 0;

  return (
    <>
      <article className="lg-card lg-rise rounded-3xl p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-4">
            <DateChip date={eventDate} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate font-semibold">{title}</p>
                <StatusPill status={assignment.status} />
              </div>
              <p className="truncate text-sm text-muted-foreground">
                {assignment.teamLeader?.name || "Team leader"}
                {ev.client || assignment.client ? ` · ${ev.client || assignment.client}` : ""}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <InfoChip icon={Users}>{assignment.staffAssigned || assignment.staffCount || 0} staff</InfoChip>
                <InfoChip icon={Clock}>{hours}h{ot > 0 ? ` · +${ot.toFixed(1)} OT` : ""}</InfoChip>
                <InfoChip icon={logged ? Play : Calendar}>
                  {logged ? `${hhmm(assignment.entryTime)} – ${hhmm(assignment.exitTime)}` : "Time not logged"}
                </InfoChip>
                {(ev.location || assignment.location) && <InfoChip icon={MapPin}>{ev.location || assignment.location}</InfoChip>}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
            <div className="lg:text-right">
              <p className="text-lg font-bold tabular-nums">{wage ? `₹${wage.toLocaleString("en-IN")}` : "—"}</p>
              <p className="text-[11px] text-muted-foreground">
                {wage ? [
                  `Base ₹${Number(assignment.basePay || 0).toLocaleString("en-IN")}`,
                  Number(assignment.overtimePay) > 0 && `OT ₹${Number(assignment.overtimePay).toLocaleString("en-IN")}`,
                  Number(assignment.commission) > 0 && `Commission ₹${Number(assignment.commission).toLocaleString("en-IN")}`,
                ].filter(Boolean).join(" · ") : "Wage after hours are logged"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {assignment.status !== "paid" && (
                <Button size="sm" variant={logged ? "outline" : "default"} onClick={() => setShowTimeModal(true)}>
                  {logged ? <Edit className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                  {logged ? "Edit time" : "Log time"}
                </Button>
              )}
              {logged && (
                <Button size="sm" variant="outline" onClick={handleGeneratePDF} disabled={loading}>
                  <Download className="h-3.5 w-3.5" /> Wage slip
                </Button>
              )}
              {logged && assignment.status !== "paid" && (
                <Button size="sm" onClick={() => setShowPay(true)}>
                  <IndianRupee className="h-3.5 w-3.5" /> Pay
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => setShowDetailsModal(true)} aria-label="View details">
                <Eye className="h-3.5 w-3.5" />
              </Button>
              {assignment.status === "completed" && (
                <Button size="sm" onClick={handleMarkAsPaid} disabled={loading}>
                  <CheckCircle className="h-3.5 w-3.5" /> Mark paid
                </Button>
              )}
            </div>
          </div>
        </div>
        {error && (
          <Alert variant="destructive" className="mt-4">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </article>

      <UpiPayDialog
        open={showPay}
        onOpenChange={setShowPay}
        payee={{ name: assignment.teamLeader?.name, upi: assignment.teamLeader?.upi_id }}
        amount={wage}
        note={`Wages · ${title}`}
        onMarkPaid={handleMarkAsPaid}
      />

      {/* Time Entry Modal */}
      <Dialog open={showTimeModal} onOpenChange={setShowTimeModal}>
        <DialogContent className="lg-scroll max-h-[92vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl">Log time · {title}</DialogTitle>
          </DialogHeader>
          <TimeTrackingForm
            assignment={{ ...assignment, eventTitle: title }}
            onTimeUpdate={handleTimeSubmit}
            onClose={() => setShowTimeModal(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Details Modal */}
      <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl">Assignment details</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[
                ["Event", title],
                ["Client", ev.client || assignment.client],
                ["Date", eventDate ? formatDate(eventDate) : "—"],
                ["Location", ev.location || assignment.location],
                ["Team leader", assignment.teamLeader?.name || "Unknown"],
                ["Staff", assignment.staffAssigned || assignment.staffCount || 0],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-surface px-3.5 py-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
                  <p className="mt-1 truncate font-medium">{value || "—"}</p>
                </div>
              ))}
            </div>
            {assignment.adminNotes && (
              <div className="rounded-2xl border border-border px-3.5 py-2.5">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Notes</p>
                <p className="mt-1 text-sm">{assignment.adminNotes}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
