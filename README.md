# Fastest Nested JSON Flattener to Dotted CSV

[![make.fun score](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/khinaohoano/json-flattener-makefun/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/khinaohoano/json-flattener-makefun/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

An entry for the make.fun bounty [Fastest Nested JSON Flattener to Dotted CSV](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce).

Reads a JSON array of row-objects from the harness's input file and writes a
deterministic, byte-exact CSV table: nested plain objects are flattened with
dotted column names, arrays are kept as compact JSON text, columns are sorted
by plain JavaScript string order, and fields are RFC4180-quoted only where
needed.

## Running

    MAKEFUN_INPUT_DIR=/input MAKEFUN_OUTPUT_DIR=/output node main.ts

Reads the single file in `MAKEFUN_INPUT_DIR` and writes the matching
`<id>.out` file in `MAKEFUN_OUTPUT_DIR`, per the competition's `program/v1`
harness contract.
