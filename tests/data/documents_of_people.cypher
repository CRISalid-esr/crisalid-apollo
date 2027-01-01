// One person for each way of having documents, or none
CREATE (:Person {uid: 'local-without-contribution', external: false})

// Contributions to projects have the same label and relationship as those to documents
CREATE (project_only:Person {uid: 'local-project-contribution-only', external: false})
CREATE (project_only)-[:HAS_CONTRIBUTION]->(:Contribution:ProjectContribution {uid: 'contribution-1'})

CREATE (absorbed_only:Person {uid: 'local-absorbed-document-only', external: false})
CREATE (absorbed:Document {uid: 'absorbed', to_be_deleted: true})
CREATE (absorbed_only)-[:HAS_CONTRIBUTION]->(:Contribution {uid: 'contribution-2', roles: ['AUTHOR']})<-[:HAS_CONTRIBUTION]-(absorbed)

CREATE (absorbed_and_surviving:Person {uid: 'local-absorbed-and-surviving', external: false})
CREATE (surviving:Document {uid: 'surviving', to_be_deleted: false})
CREATE (absorbed_and_surviving)-[:HAS_CONTRIBUTION]->(:Contribution {uid: 'contribution-3', roles: ['AUTHOR']})<-[:HAS_CONTRIBUTION]-(absorbed)
CREATE (absorbed_and_surviving)-[:HAS_CONTRIBUTION]->(:Contribution {uid: 'contribution-4', roles: ['AUTHOR']})<-[:HAS_CONTRIBUTION]-(surviving)

CREATE (without_flag:Person {uid: 'local-document-without-flag', external: false})
CREATE (without_flag)-[:HAS_CONTRIBUTION]->(:Contribution {uid: 'contribution-5', roles: ['AUTHOR']})<-[:HAS_CONTRIBUTION]-(:Document {uid: 'unflagged'})
