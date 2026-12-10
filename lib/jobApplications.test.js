const test = require("node:test");
const assert = require("node:assert/strict");

const { APPLICATION_WHERE, applicationSubject, serializeApplication } = require("./jobApplications");

test("an application's subject is found by the admin filter and gives back the position", () => {
  const subject = applicationSubject("Sales Executive");
  assert.ok(subject.startsWith(APPLICATION_WHERE.subject.startsWith));
  assert.equal(serializeApplication({ subject }).position, "Sales Executive");
});

test("only the resume's file name is sent to the list, never its contents", () => {
  const subject = applicationSubject("Chemist");
  assert.deepEqual(serializeApplication({ subject }, { filename: "cv.pdf", data: "secret" }).resume, { filename: "cv.pdf" });
  assert.equal(serializeApplication({ subject }).resume, null);
});
