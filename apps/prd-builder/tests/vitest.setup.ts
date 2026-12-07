// Testing Library waits 1 second by default for an element to appear (findBy, waitFor). A busy CI runner (Windows, or Intel
// under Rosetta) can take longer while the screen renders, so it waits up to 4 seconds. A test that is wrong still fails.
import { configure } from '@testing-library/react'

configure({ asyncUtilTimeout: 4000 })
