import { createTestServer, runCypherFile } from "../setup";

type Person = {
  uid: string;
  display_name: string;
  identifiers: { type: string; value: string }[];
  names: PersonName[];
  membershipsConnection: {
    edges: {
      properties: {
        start_date: string;
        end_date: string;
        position_code: string;
      };
      node: OrganizationUnit;
    }[];
  };
  employmentsConnection: {
    edges: {
      properties: {
        start_date: string;
        end_date: string;
        position_code: string;
      };
      node: OrganizationUnit;
    }[];
  };
  recorded_by: SourcePerson[];
};
type SourcePerson = {
  uid: string;
  name: string;
  source: string;
  source_identifier: string;
  identifiers: { type: string; value: string }[];
};
type PersonName = {
  first_names: Literal[];
  last_names: Literal[];
};
type Literal = {
  value: string;
  language: string;
};
type OrganizationUnit = {
  uid: string;
  generic_type: string;
  national_type: string | null;
  identifiers: { type: string; value: string }[];
  long_labels: Literal[];
  short_labels: Literal[];
  types: string[];
};
type PeopleResponse = {
  people: Person[];
};

test("Fetch person data", async () => {
  const server = await createTestServer();
  await runCypherFile("tests/data/graph.cypher");

  const GET_PEOPLE = `
                query People {
                        people {
                          display_name
                          identifiers {
                            type
                            value
                          }
                          membershipsConnection {
                            edges {
                              properties {
                                start_date
                                end_date
                                position_code
                              }
                              node {
                                generic_type
                                national_type
                                identifiers {
                                  type
                                  value
                                }
                                long_labels {
                                  language
                                  value
                                }
                                short_labels {
                                  language
                                  value
                                }
                                types
                                uid
                              }
                            }
                          }
                          employmentsConnection {
                            edges {
                              properties {
                                start_date
                                end_date
                                position_code
                              }
                              node {
                                generic_type
                                national_type
                                identifiers {
                                  type
                                  value
                                }
                                long_labels {
                                  language
                                  value
                                }
                                short_labels {
                                  language
                                  value
                                }
                                types
                                uid
                              }
                            }
                          }
                          names {
                            first_names {
                              language
                              value
                            }
                            last_names {
                              language
                              value
                            }
                          }
                          recorded_by {
                            uid
                            name
                            source
                            source_identifier
                            identifiers {
                              type
                              value
                            }
                          }
                        }
                      }
              `;
  const res = await server.executeOperation({ query: GET_PEOPLE });
  const body = res.body;
  if (body?.kind !== "single") {
    fail("Expected single result");
  }
  const result = body.singleResult;
  if (result.errors) {
    console.error(JSON.stringify(result.errors, null, 2));
  }
  expect(result.errors).toBeUndefined();
  const personData = result.data as PeopleResponse;
  expect(personData?.people).toHaveLength(1);
  const person: Person = personData?.people[0];
  if (typeof person !== "object") {
    fail("Expected object");
  }
  expect(person?.display_name).toBeNull();
  expect(person?.identifiers).toHaveLength(3);
  const identifiers = person?.identifiers;
  expect(identifiers).toContainEqual({
    type: "orcid",
    value: "0000-0001-2345-6789",
  });
  expect(identifiers).toContainEqual({
    type: "idref",
    value: "012345678",
  });
  expect(identifiers).toContainEqual({
    type: "local",
    value: "jdurand@univ-domain.edu",
  });
  expect(person?.membershipsConnection.edges).toHaveLength(3);

  const researchUnitMembership = person?.membershipsConnection.edges.find(
    (e) => e.node.uid === "local-123456"
  );
  expect(researchUnitMembership).toBeDefined();
  expect(researchUnitMembership!.properties.start_date).toBeNull();
  expect(researchUnitMembership!.properties.end_date).toBeNull();
  expect(researchUnitMembership!.properties.position_code).toBeNull();
  const node = researchUnitMembership!.node;
  expect(node.generic_type).toEqual("unit");
  expect(node.national_type).toEqual("UMR");
  expect(node.identifiers).toHaveLength(1);
  expect(node.identifiers).toContainEqual({ type: "local", value: "123456" });
  expect(node.long_labels).toHaveLength(1);
  expect(node.long_labels).toContainEqual({
    language: "fr",
    value: "Laboratoire de recherche en astrophysique",
  });
  expect(node.short_labels).toHaveLength(1);
  expect(node.short_labels).toContainEqual({ language: "fr", value: "LRA" });
  expect(node.types).toHaveLength(3);
  expect(node.types).toContainEqual("OrganizationUnit");
  expect(node.types).toContainEqual("Unit");
  expect(node.types).toContainEqual("ResearchUnit");

  const deptMembership = person?.membershipsConnection.edges.find(
    (e) => e.node.uid === "local-DEPT-PHY-001"
  );
  expect(deptMembership).toBeDefined();
  expect(deptMembership!.node.generic_type).toEqual("institution_subdivision");
  expect(deptMembership!.node.types).toContainEqual("InstitutionSubdivision");
  expect(deptMembership!.node.long_labels).toContainEqual({
    language: "fr",
    value: "Département de physique",
  });

  const teamMembership = person?.membershipsConnection.edges.find(
    (e) => e.node.uid === "local-TEAM-ASTRO-001"
  );
  expect(teamMembership).toBeDefined();
  expect(teamMembership!.node.generic_type).toEqual("team");
  expect(teamMembership!.node.types).toContainEqual("Team");
  expect(teamMembership!.node.long_labels).toContainEqual({
    language: "fr",
    value: "Groupe d'astrophysique observationnelle",
  });
  expect(person?.employmentsConnection.edges).toHaveLength(1);
  const employment = person?.employmentsConnection.edges[0];
  expect(employment.properties.start_date).toBeNull();
  expect(employment.properties.end_date).toBeNull();
  expect(employment.properties.position_code).toEqual("PR");
  const employmentNode = employment.node;
  expect(employmentNode.generic_type).toEqual("institution");
  expect(employmentNode.national_type).toBeNull();
  expect(employmentNode.identifiers).toHaveLength(2);
  expect(employmentNode.identifiers).toContainEqual({
    type: "uai",
    value: "02345",
  });
  expect(employmentNode.identifiers).toContainEqual({
    type: "ror",
    value: "https://ror.org/0etdup01x",
  });
  expect(employmentNode.long_labels).toHaveLength(1);
  expect(employmentNode.long_labels).toContainEqual({
    language: "fr",
    value: "Université Étienne Dupond",
  });
  expect(employmentNode.short_labels).toHaveLength(0);
  expect(employmentNode.types).toHaveLength(2);
  expect(employmentNode.types).toContainEqual("OrganizationUnit");
  expect(employmentNode.types).toContainEqual("Institution");
  expect(employmentNode.uid).toEqual("uai-02345");
  expect(person?.names).toHaveLength(2);
  const names = person?.names;
  expect(names).toContainEqual({
    first_names: [
      {
        language: "fr",
        value: "Jeannette",
      },
    ],
    last_names: [
      {
        language: "fr",
        value: "Dupont",
      },
    ],
  });
  expect(names).toContainEqual({
    first_names: [
      {
        language: "fr",
        value: "Jeannette",
      },
    ],
    last_names: [
      {
        language: "fr",
        value: "Durand",
      },
    ],
  });
  // Source persons that recorded this person, reachable through `recorded_by`.
  expect(person?.recorded_by).toBeDefined();
  expect(person?.recorded_by).toHaveLength(2);

  const halSourcePerson = person?.recorded_by.find(
    (sp) => sp.uid === "hal-jdurand",
  );
  expect(halSourcePerson).toBeDefined();
  expect(halSourcePerson?.name).toEqual("Jeannette Durand");
  expect(halSourcePerson?.source).toEqual("hal");
  expect(halSourcePerson?.source_identifier).toEqual("jdurand");
  // SourcePersonIdentifier type/value reachable from a Person via recorded_by.
  expect(halSourcePerson?.identifiers).toHaveLength(2);
  expect(halSourcePerson?.identifiers).toContainEqual({
    type: "id_hal_s",
    value: "jeannette-durand",
  });
  expect(halSourcePerson?.identifiers).toContainEqual({
    type: "id_hal_i",
    value: "987123",
  });

  const idrefSourcePerson = person?.recorded_by.find(
    (sp) => sp.uid === "idref-jdurand",
  );
  expect(idrefSourcePerson).toBeDefined();
  expect(idrefSourcePerson?.name).toEqual("Jeannette Durand");
  expect(idrefSourcePerson?.source).toEqual("idref");
  expect(idrefSourcePerson?.source_identifier).toEqual("012345678");
  expect(idrefSourcePerson?.identifiers).toHaveLength(1);
  expect(idrefSourcePerson?.identifiers).toContainEqual({
    type: "idref",
    value: "012345678",
  });
}, 20000);

test("Fetch person identifier validation flag", async () => {
  const server = await createTestServer();
  await runCypherFile("tests/data/graph.cypher");

  const GET_IDENTIFIER_FLAGS = `
                query People {
                        people {
                          identifiers {
                            type
                            value
                            validated
                          }
                        }
                }
        `;

  const response = await server.executeOperation({
    query: GET_IDENTIFIER_FLAGS,
  });
  if (response.body.kind !== "single") {
    throw new Error("Expected a single result");
  }
  const result = response.body.singleResult;
  expect(result.errors).toBeUndefined();
  const identifiers = (result.data as PeopleResponse)?.people[0]?.identifiers;
  expect(identifiers).toContainEqual({
    type: "idref",
    value: "012345678",
    validated: true,
  });
  expect(identifiers).toContainEqual({
    type: "orcid",
    value: "0000-0001-2345-6789",
    validated: true,
  });
  // The flag is absent on identifiers never confirmed by a user
  expect(identifiers).toContainEqual({
    type: "local",
    value: "jdurand@univ-domain.edu",
    validated: null,
  });
}, 20000);

test("Fetch person by public identifier", async () => {
  const server = await createTestServer();
  await runCypherFile("tests/data/graph.cypher");

  const res = await server.executeOperation({
    query: `
      query {
        people(where: { public_id: "3d9f1b62-7c4e-4a85-b0d1-6e2f8a57c390" }) {
          uid
          public_id
        }
      }
    `,
  });
  const body = res.body;
  if (body?.kind !== "single") fail("Expected single result");
  expect(body.singleResult.errors).toBeUndefined();
  expect(body.singleResult.data).toEqual({
    people: [
      {
        uid: "local-jdurand@univ-domain.edu",
        public_id: "3d9f1b62-7c4e-4a85-b0d1-6e2f8a57c390",
      },
    ],
  });
}, 20000);

test("Tell whether a person has documents", async () => {
  const server = await createTestServer();
  await runCypherFile("tests/data/documents_of_people.cypher");

  const { body } = await server.executeOperation({
    query: `
      query {
        people(sort: [{ uid: ASC }]) { uid has_documents }
        with_documents: people(
          where: { has_documents_EQ: true }
          sort: [{ uid: ASC }]
        ) { uid }
      }
    `,
  });
  if (body.kind !== "single") throw new Error("Expected a single result");
  expect(body.singleResult.errors).toBeUndefined();
  expect(body.singleResult.data).toEqual({
    people: [
      { uid: "local-absorbed-and-surviving", has_documents: true },
      { uid: "local-absorbed-document-only", has_documents: false },
      { uid: "local-document-without-flag", has_documents: true },
      { uid: "local-project-contribution-only", has_documents: false },
      { uid: "local-without-contribution", has_documents: false },
    ],
    with_documents: [
      { uid: "local-absorbed-and-surviving" },
      { uid: "local-document-without-flag" },
    ],
  });
}, 20000);
