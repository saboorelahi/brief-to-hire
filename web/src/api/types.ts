// Mirrors the Pydantic models in api/. Keep the two in step.

/** api/demo_events.py: DemoEvent */
export type DemoEvent = {
  step: number;
  total: number;
  agent: string;
  message: string;
};
