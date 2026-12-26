/** Prints the merged schema bundle to stdout (used by the Python code generator). */
import { allSchemas, bundle } from "./bundle.ts";

process.stdout.write(`${JSON.stringify(bundle(allSchemas()), null, 2)}\n`);
