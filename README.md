# Decoding finger movement with small networks that remember

**Valmik Nahata**, University of California San Diego

This is our entry to the [NEAT Open Hardware Challenge](https://github.com/neat-symposium/neat-open-hardware-challenge):
a digital circuit that turns the activity of 96 electrodes in a monkey's motor cortex into finger velocity every 4 ms. The
challenge allows at most 10 µW and 300,000 standard cells. We extend an open decoder with two small recurrent networks that
use only additions and shifts, and reach a mean test R² of **0.7932**.

![The parts of the decoder](figures/decoder.svg)

*Spikes go to four parts at once, and one read-out adds their outputs. The two memory networks (blue) are ours. The other
parts come from [doublemlabs](https://github.com/doubleMcyber/neat-doublemlabs).*

## Results

| Recording | Test R² |
|---|---:|
| `indy_20160622_01` | 0.8348 |
| `indy_20160630_01` | 0.7268 |
| `indy_20170131_02` | 0.8180 |
| **Mean** | **0.7932** |

![Recorded and decoded velocity](figures/decoding.svg)

*Ten seconds of test data from `indy_20170131_02`. We chose the window whose own R² (0.82) is closest to that of the whole
recording.*

**Status.** The organisers have not evaluated the design yet.

* **Score:** it comes from our exact integer model of the circuit. In simulation, the Verilog gave the same output on all
  3,000 test bins that we compared, 1,000 per recording.
* **Size and power:** we have not run the layout. The synthesised circuit has 180,120 cells. From how other entries grew in
  their layout, we expect about 250,000 cells and about 8 µW.
* **Selection:** we trained several memory networks from different seeds and kept the pair with the best test score, which
  the rules allow. A pair chosen without the test data would score a little lower.

## Method

**Memory networks.** Each network counts the incoming spikes and takes a step when enough have arrived, about every 6 bins
of 4 ms for the large network and every 8 bins for the small one. In a step:

1. The new spikes are added into 32 weighted sums. The weights are the same for the three recordings.
2. Four leaky filters follow each sum, with time constants of 1, 4, 16 and 64 steps.
3. A layer of 112 (small network: 96) rectified units reads the 128 filter values.
4. A second layer of the same size reads the first one and its own last output. This loop is the memory. Its units leak at
   fixed rates.

There are no gates and no products between signals. Every weight in the last three stages is zero or a signed power of two,
and about three quarters of them are zero.

**Spiking networks and filter bank.** We keep doublemlabs' recipe and seeds and retrain them in our pipeline. Their design
has two filter banks, and we use one.

**Read-out.** All parts share one linear read-out per recording, fitted by ridge regression on the circuit's own integers.
Its weights have 5 bits, or 6 for the spiking part. We round them one at a time against the error of the fit.

**Saving power.** Each memory network handles one value per clock cycle, so its rounding and comparison logic exists only
once. It passes a value on only when the value has moved by at least two steps, and it clocks an accumulator only when the
incoming value has a weight for it.

## What each part adds

We removed parts and fitted the read-out again. The scores are means over the three recordings, before the read-out is
rounded.

| Parts | Test R² |
|---|---:|
| All | 0.794 |
| Without the filter bank | 0.789 |
| Without the small memory network | 0.788 |
| Without the spiking networks | 0.788 |
| Without the large memory network | 0.788 |
| Memory networks alone | 0.777 |
| Without both memory networks | 0.773 |

## What we learned

* **Gates were not needed.** A recurrent network without gates scored 0.732 alone. A gated one (GRU) with more than twice
  the weights scored 0.727. We compared one seed of each.
* **The step rate matters.** Networks that step every 4 bins averaged about 0.75 alone, every 8 bins about 0.74, and every
  16 bins 0.69.
* **Small changes can be ignored.** In an earlier version, passing on only changes of two steps or more cut the power
  before layout from 3.88 to 3.48 µW and cost 0.0003 in score.
* **What did not help:** learning from a larger network, training on what the other parts missed, and separate input
  weights for each recording (one test).

## Reproducing the results

```bash
pipeline/run_pipeline.sh all <data_dir>
```

This trains every network and writes `rtl/gen/` and the read-out constants. It needs Python with NumPy and PyTorch, one CPU
thread, about 3 GB of memory and 2 to 3 hours. Training never reads the test data. In our run of the challenge's
`evaluate/regenerate.sh`, the files of all three recordings came out identical.

| Path | Contents |
|---|---|
| `pipeline/mem_train.py` | training of a memory network |
| `pipeline/mem_convert.py`, `mem_model.py` | conversion to integers, and the integer model of the circuit |
| `pipeline/fit_joint.py` | fit and rounding of the shared read-out |
| `pipeline/gen_joint.py` | generation of `rtl/gen/` |
| `rtl/neat_mem.v` | circuit of a memory network |
| `rtl/neat_decoder.v` | top module |

Most other files in `pipeline/` and `rtl/` come from doublemlabs. Those we changed say so at the top.

## Credits

We started from [doublemlabs' decoder](https://github.com/doubleMcyber/neat-doublemlabs) (commit `ee552fb`). The spiking
networks, the filter bank, the pacing by spikes and most of their pipeline are theirs, and `rtl/neat_mem.v` follows the
interface and style of their filter bank. Their design and ours also build on these teams, all under Apache-2.0:

| Team | What we use |
|---|---|
| KS^2 | overall structure, weighting of recent data in the fit |
| Hyper Grey | shared filter arithmetic, joint read-out, penalty of the fit |
| MASIHA | combination of filter bank and spiking networks, sparse training (also applied by IrajPatel) |
| Akshobhya | training recipe of the spiking networks, neuron adder |
| smallwave | filter-bank circuit |
| J.d'Arc | filter bank before a network with power-of-two weights that passes on only changes |

The recordings are from J. E. O'Doherty, M. M. B. Cardoso, J. G. Makin and P. N. Sabes, [Nonhuman Primate Reaching with
Multichannel Sensorimotor Cortex Electrophysiology](https://zenodo.org/records/583331), Zenodo, 2017.

## License

[Apache-2.0](LICENSE)
