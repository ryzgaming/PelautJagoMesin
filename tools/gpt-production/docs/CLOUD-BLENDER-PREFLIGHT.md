# Cloud Blender compatibility preflight

This branch tests whether native Blender 5.2.5 can build a hollow synthetic tube and rotating part, render with Cycles CPU, write a native .blend and GLB, and reimport the GLB with topology/volume checks. It is a software CI test, not a Shinko, Tanabe, or Alfa Laval model and not an AI-agent execution receipt.

Workflow uses a standard Ubuntu hosted runner, pinned Blender release and official checksum, restricted branch, read-only token, one concurrent job, 15-minute timeout, no private assets, no service secrets and no artifact uploads. Never use this public workflow for premium geometry or private engineering records. No external agent installation or paid runner. Review actual job log and report before trusting compatibility. No change to production catalogue or deployment. 

Next stage after preflight: choose approved private compute/storage, scoped credentials, budget protection, real dispatch/lease and per-agent receipts. Connect to existing Alur without exposing secrets or claiming independent QA from deterministic CI. Retain local-to-worker/headless option instead of a remote unauthenticated Blender socket. 
