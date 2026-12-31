"use client";

import { type CSSProperties, useState } from "react";
import { Segmented } from "../ui/Segmented";
import { judge, LIMITS, REQUESTS } from "./policy";
import s from "./AgentLimits.module.css";

/** What an AI agent may do through the command line, with real money closed and open. */
export function AgentLimits() {
  const [realFunds, setRealFunds] = useState(false);
  return (
    <div className={s.panel} data-stand="" data-draw="">
      <div className={s.head}>
        <h3>What your AI agent may do</h3>
        <div className={s.switch}>
          <span aria-hidden="true">Real money</span>
          <Segmented<boolean>
            name="real-funds"
            legend="Real money for the agent"
            value={realFunds}
            options={[
              { value: false, label: "Closed" },
              { value: true, label: "Open", tone: "short" },
            ]}
            onChange={setRealFunds}
          />
        </div>
      </div>
      <table>
        <thead className="sr-only">
          <tr>
            <th scope="col">The agent asks for</th>
            <th scope="col">Answer</th>
          </tr>
        </thead>
        <tbody>
          {REQUESTS.map(({ asks, request }, row) => {
            const { runs, why } = judge(request, { realFunds });
            return (
              <tr key={asks}>
                <th scope="row">{asks}</th>
                <td data-runs={runs}>
                  <div key={why} className={s.answer} style={{ "--row": row } as CSSProperties}>
                    <b>{runs ? "Runs" : "Refused"}</b>
                    <span>{why}</span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className={s.note}>
        You open real money yourself, in the file <code>agent-policy.json</code>. The limits there start at{" "}
        {LIMITS.maxTotalMargin} USDC for all grids together. They catch an agent&rsquo;s mistakes, but not a hostile
        program that can edit the file.
      </p>
    </div>
  );
}
