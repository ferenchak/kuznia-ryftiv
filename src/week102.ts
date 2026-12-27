// v102: is there a letter about last week? Asked by Town, the star map and the letters' own button.
import { legacy } from './centre67';
import { owed102 } from './post102';
import { seasonResult } from './season';
export const weekWaits = () => owed102().length > 0 || !!seasonResult() || !!legacy();
