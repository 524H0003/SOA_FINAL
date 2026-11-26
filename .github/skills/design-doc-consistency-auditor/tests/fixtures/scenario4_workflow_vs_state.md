# Scenario 4: business workflow does not match the state diagram

## Workflow (Use Case)

A payment may be cancelled from state Pending or from state Confirmed.

## State transitions

state Payment {
  [*] --> Pending
  Pending --> Paid
  Paid --> [*]
}