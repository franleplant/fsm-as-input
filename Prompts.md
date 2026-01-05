@machine.json contains a fsm specification of an application. Your task is to implement the flows described in such an application in next.js, react, typescript, shadcnui, zod, a mock rest api that stores in disk and @tanstack/query for fetching data.
  you should implement in a new subdirectory called impl_v2.

  We expect two main outputs

  - a fully functioning implementation of the state machine in the above tech stack.
  - a set of e2e playwright tests that should cover all cases described in the state machine.,


  I repeat, the INPUT is the state machine described in @machine.json and the output is a fully functioning app with it's corresponding e2e playwright tests.
  the output is a function of the input.
  both outputs shouldn't depend on each other as much as possible (you will need test anchors but not much more).


  Both outputs MUST implement in their own different ways the state machine.

  - DO NOT embedded the state machine in the output code, just encode it's logic in the described tech stack.
  - DO NOT use reducers or any other centralized state BUT the @tastack/query



  Ultrathink.