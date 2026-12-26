// The first thing that runs. The loading screen is there at once, everything else follows.
import { failed } from './loading'

import('./main').catch(failed)
