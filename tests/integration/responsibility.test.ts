import { createTestServer, runCypherFile } from "../setup";

const execute = async (query: string) => {
  const server = await createTestServer();
  await runCypherFile("tests/data/graph.cypher");

  const { body } = await server.executeOperation({ query });
  if (body.kind !== "single") throw new Error("Expected a single result");
  expect(body.singleResult.errors).toBeUndefined();
  return body.singleResult.data;
};

test("Fetch the responsibilities of a person", async () => {
  const data = await execute(`
    query {
      people {
        responsibilities(sort: [{ start_date: ASC }]) {
          uid
          source
          start_date
          end_date
          organization { uid public_id types }
          position {
            code
            generic_code
            local_code
            category
            labels(sort: [{ language: ASC }]) { language value }
          }
          labels { language value }
        }
      }
    }
  `);

  const organization = [
    {
      uid: "local-123456",
      public_id: "5b0f6c1e-8d2a-4f37-9c64-1e7a90b3d852",
      types: expect.arrayContaining(["ResearchUnit"]),
    },
  ];
  expect(data).toEqual({
    people: [
      {
        responsibilities: [
          {
            uid: "e2a7c4d0-51b8-4f6e-9a3d-7c0b1f8e2d64",
            source: "cli",
            start_date: "2019-09-01",
            end_date: "2023-08-31",
            organization,
            position: [
              {
                code: "D30/DIR_LABO",
                generic_code: "D30",
                local_code: "DIR_LABO",
                category: "organizational",
                labels: [
                  { language: "en", value: "Laboratory Director" },
                  { language: "fr", value: "Directeur·rice de laboratoire" },
                ],
              },
            ],
            labels: [{ language: "fr", value: "Directrice par intérim" }],
          },
          {
            uid: "90f3b6a1-2c7d-4e58-8b14-d5a6e9c03f72",
            source: "cli",
            start_date: null,
            end_date: null,
            organization,
            position: [
              {
                code: "FUNC_ADMIN",
                generic_code: "FUNC_ADMIN",
                local_code: null,
                category: "access_control",
                labels: [],
              },
            ],
            labels: [],
          },
        ],
      },
    ],
  });
}, 20000);

test("Find who holds a position in an organization unit", async () => {
  const data = await execute(`
    query {
      responsibilities(
        where: {
          organization_SOME: { uid_EQ: "local-123456" }
          position_SOME: { generic_code_EQ: "D30" }
        }
      ) {
        uid
        person { uid }
      }
    }
  `);

  expect(data).toEqual({
    responsibilities: [
      {
        uid: "e2a7c4d0-51b8-4f6e-9a3d-7c0b1f8e2d64",
        person: [{ uid: "local-jdurand@univ-domain.edu" }],
      },
    ],
  });
}, 20000);
